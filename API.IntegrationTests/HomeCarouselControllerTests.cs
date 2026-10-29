using API.Controllers;
using API.Data;
using API.DTOs;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace API.IntegrationTests;

public sealed class HomeCarouselControllerTests
{
    private static AppDbContext CreateContext() => new(new DbContextOptionsBuilder<AppDbContext>()
        .UseInMemoryDatabase($"home-carousel-{Guid.NewGuid():N}").Options);

    [Fact]
    public async Task Admin_can_create_mixed_media_slide_linked_to_software()
    {
        await using var db = CreateContext();
        var product = await AddProduct(db, isSoftware: true);
        var controller = new HomeCarouselController(db);
        var request = new UpsertHomeCarouselSlideRequest(
            "Run your operation from one place", "A connected software campaign.", "View software",
            product.ProductId, 1, true, 10, "seconds", "campaign.png", "image/png", Convert.ToBase64String(PngBytes()));

        var created = Assert.IsType<CreatedAtActionResult>((await controller.Create(request)).Result);
        var dto = Assert.IsType<HomeCarouselSlideDto>(created.Value);
        Assert.True(dto.IsSoftware);
        Assert.Equal(product.ProductId, dto.ProductId);
        Assert.Equal(10, dto.DisplayDurationValue);
        Assert.Equal("seconds", dto.DisplayDurationUnit);
        Assert.Equal($"/api/home-carousel/{dto.HomeCarouselSlideId}/media", dto.MediaUrl);

        var publicResult = Assert.IsType<OkObjectResult>((await controller.GetActive()).Result);
        var publicSlides = Assert.IsAssignableFrom<IReadOnlyList<HomeCarouselSlideDto>>(publicResult.Value);
        Assert.Equal(dto.HomeCarouselSlideId, Assert.Single(publicSlides).HomeCarouselSlideId);
    }

    [Fact]
    public async Task Public_list_excludes_hidden_slides_and_slides_for_inactive_products()
    {
        await using var db = CreateContext();
        var active = await AddProduct(db, false, "Active product");
        var inactive = await AddProduct(db, false, "Inactive product", isActive: false);
        db.HomeCarouselSlides.AddRange(Slide(active, true, 1), Slide(active, false, 2), Slide(inactive, true, 3));
        await db.SaveChangesAsync();

        var result = Assert.IsType<OkObjectResult>((await new HomeCarouselController(db).GetActive()).Result);
        var slides = Assert.IsAssignableFrom<IReadOnlyList<HomeCarouselSlideDto>>(result.Value);
        Assert.Equal("Active product campaign", Assert.Single(slides).Title);
    }

    [Fact]
    public async Task Upload_rejects_media_whose_signature_does_not_match_content_type()
    {
        await using var db = CreateContext();
        var product = await AddProduct(db, false);
        var request = new UpsertHomeCarouselSlideRequest(
            "Campaign", null, null, product.ProductId, 1, true,
            5, "seconds",
            "not-video.mp4", "video/mp4", Convert.ToBase64String(PngBytes()));

        var result = (await new HomeCarouselController(db).Create(request)).Result;
        Assert.IsType<BadRequestObjectResult>(result);
        Assert.Empty(db.HomeCarouselSlides);
    }

    [Fact]
    public void Public_reads_are_anonymous_and_admin_mutations_require_admin_role()
    {
        Assert.NotNull(typeof(HomeCarouselController).GetMethod(nameof(HomeCarouselController.GetActive))!
            .GetCustomAttributes(typeof(AllowAnonymousAttribute), true).SingleOrDefault());
        var authorize = Assert.Single(typeof(HomeCarouselController).GetMethod(nameof(HomeCarouselController.Create))!
            .GetCustomAttributes(typeof(AuthorizeAttribute), true).Cast<AuthorizeAttribute>());
        Assert.Equal("Admin", authorize.Roles);
    }

    private static async Task<Product> AddProduct(AppDbContext db, bool isSoftware, string title = "Connected catalog item", bool isActive = true)
    {
        var category = new ProductCategory { Title = $"Category {Guid.NewGuid():N}", Type = isSoftware ? "Software" : "Product", IsActive = true };
        var product = new Product
        {
            Title = title,
            ProductCategory = category,
            Whatisit = "Description",
            KeyFeatures = "Features",
            Whereisused = "Use cases",
            IsApp = isSoftware,
            IsActive = isActive
        };
        db.Products.Add(product);
        await db.SaveChangesAsync();
        return product;
    }

    private static HomeCarouselSlide Slide(Product product, bool active, int order) => new()
    {
        Title = $"{product.Title} campaign",
        ButtonLabel = "View details",
        MediaFileName = "campaign.png",
        MediaContentType = "image/png",
        MediaData = PngBytes(),
        Product = product,
        ProductId = product.ProductId,
        SortOrder = order,
        IsActive = active
    };

    private static byte[] PngBytes() => [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0];
}
