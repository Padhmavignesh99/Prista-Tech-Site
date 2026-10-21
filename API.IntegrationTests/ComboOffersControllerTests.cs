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
            Title = "Starter combo",
            HardwareItems = [new() { ProductId = 1, Price = 400m }],
            SoftwareItems = [new() { ProductPlanId = 2, Price = 300m }],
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
    public async Task Public_list_returns_live_and_scheduled_offers_but_not_expired_offers()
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
        var response = Assert.IsType<OkObjectResult>(await controller.Get(null, null, false, CancellationToken.None));
        var json = JsonSerializer.Serialize(response.Value);

        Assert.Contains("Live hardware", json);
        Assert.DoesNotContain("Expired hardware", json);
        Assert.Contains("Scheduled hardware", json);
    }

    [Fact]
    public async Task Create_persists_individual_and_group_plans_for_the_same_software_product()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase($"combo-create-{Guid.NewGuid():N}").Options);
        db.Products.AddRange(Product(1, "Gateway", false), Product(2, "Sensor", false),
            Product(10, "Monitor", true));
        db.ProductPlans.AddRange(
            new ProductPlan { ProductPlanId = 20, ProductId = 10, PlanType = "Individual", DurationInMonths = 6, Price = 300m, IsActive = true },
            new ProductPlan { ProductPlanId = 21, ProductId = 10, PlanType = "Group", DurationInMonths = 12, NoOfLicensesAssigned = 10, Price = 500m, IsActive = true });
        await db.SaveChangesAsync();
        var controller = new ComboOffersController(db);
        var request = new ComboOfferUpsertRequest
        {
            Title = "Factory launch kit",
            HardwareItems = [new() { ProductId = 1, Price = 900m }, new() { ProductId = 2, Price = 200m }],
            SoftwareItems = [new() { ProductPlanId = 20, Price = 250m }, new() { ProductPlanId = 21, Price = 400m }],
            DiscountPercent = 10m, OfferStartUtc = DateTime.UtcNow.AddMinutes(-1),
            OfferEndUtc = DateTime.UtcNow.AddDays(7), IsActive = true
        };

        var created = Assert.IsType<OkObjectResult>(await controller.Create(request, CancellationToken.None));
        var createdJson = JsonSerializer.Serialize(created.Value);
        var offer = await db.ComboOffers.Include(x => x.HardwareItems).Include(x => x.SoftwareItems).SingleAsync();
        Assert.Equal($"COMBO-{offer.Id}", offer.Code);
        Assert.Equal(2, offer.HardwareItems.Count);
        Assert.Equal(2, offer.SoftwareItems.Count);
        Assert.Contains(offer.SoftwareItems, item => item.ProductPlanId == 20);
        Assert.Contains(offer.SoftwareItems, item => item.ProductPlanId == 21);
        Assert.Contains("Factory launch kit", createdJson);
        Assert.Contains("hardwareItems", createdJson);
        Assert.Contains("softwareItems", createdJson);
        using (var document = JsonDocument.Parse(createdJson))
        {
            var returnedPlans = document.RootElement.GetProperty("softwareItems").EnumerateArray().ToArray();
            Assert.Equal(2, returnedPlans.Length);
            Assert.All(returnedPlans, item => Assert.Equal(10, item.GetProperty("productId").GetInt32()));
            Assert.Contains(returnedPlans, item => item.GetProperty("planType").GetString() == "Individual");
            Assert.Contains(returnedPlans, item => item.GetProperty("planType").GetString() == "Group");
        }

        controller.ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() };
        var publicResult = Assert.IsType<OkObjectResult>(await controller.Get(null, null, false, CancellationToken.None));
        var publicJson = JsonSerializer.Serialize(publicResult.Value);
        Assert.Contains("Factory launch kit", publicJson);
        Assert.Contains($"COMBO-{offer.Id}", publicJson);
    }

    [Fact]
    public async Task Delete_permanently_removes_offer_and_its_components()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase($"combo-delete-{Guid.NewGuid():N}").Options);
        db.Products.AddRange(Product(1, "Gateway", false), Product(10, "Monitor", true));
        db.ProductPlans.Add(new ProductPlan { ProductPlanId = 20, ProductId = 10, PlanType = "Individual", DurationInMonths = 6, Price = 300m, IsActive = true });
        db.ComboOffers.Add(Offer(1, 1, DateTime.UtcNow.AddHours(-1), DateTime.UtcNow.AddHours(1)));
        await db.SaveChangesAsync();

        var controller = new ComboOffersController(db);
        Assert.IsType<NoContentResult>(await controller.Delete(1, CancellationToken.None));

        Assert.Empty(await db.ComboOffers.ToListAsync());
        Assert.Empty(await db.ComboOfferHardwareItems.ToListAsync());
        Assert.Empty(await db.ComboOfferSoftwareItems.ToListAsync());
    }

    private static Product Product(int id, string title, bool isApp) => new()
    {
        ProductId = id, Title = title, IsApp = isApp, IsActive = true,
        Whatisit = title, KeyFeatures = title, Whereisused = title
    };

    private static ComboOffer Offer(int id, int hardwareId, DateTime start, DateTime end) => new()
    {
        Id = id, Title = $"Combo {id}", Code = $"COMBO-{id}", HardwareProductId = hardwareId, SoftwarePlanId = 20,
        HardwarePrice = 400m, SoftwarePrice = 300m, OfferStartUtc = start, OfferEndUtc = end, IsActive = true
        , HardwareItems = [new() { ProductId = hardwareId, Price = 400m }],
        SoftwareItems = [new() { ProductPlanId = 20, Price = 300m }]
    };
}
