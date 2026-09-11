using API.Controllers;
using API.Data;
using API.DTOs;
using API.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Moq;
using System.Security.Claims;
using Xunit;

namespace API.IntegrationTests;

public sealed class CatalogSeedAndProductsApiTests
{
    [Fact]
    public async Task Catalog_seed_is_idempotent_and_persists_product_and_software_media()
    {
        await using var services = await CreateServicesAsync();

        await SeedCatalogAsync(services);
        await SeedCatalogAsync(services);

        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var products = await db.Products.Include(x => x.ProductImages).ToListAsync();

        Assert.Contains(products, product => product.IsApp != true);
        Assert.Contains(products, product => product.IsApp == true);
        Assert.All(products, product => Assert.NotEmpty(product.LogoFileName ?? []));
        Assert.All(products, product => Assert.Contains(product.ProductImages,
            image => image.IsActive != false && image.ImageData.Length > 0));
        Assert.Equal(3, await db.CatalogDefaultMedia.CountAsync());
        Assert.Equal(products.Count, products.Select(x => x.Title.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).Count());
    }

    [Fact]
    public async Task Products_api_filters_by_is_app_and_serves_product_and_software_detail_media()
    {
        await using var services = await CreateServicesAsync();
        await SeedCatalogAsync(services);

        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var controller = new ProductsController(db)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(
                        [new Claim(ClaimTypes.Role, "Admin")], "IntegrationTest"))
                }
            }
        };

        var softwareResponse = Assert.IsType<OkObjectResult>(await controller.GetAll(isApp: true));
        var software = Assert.IsAssignableFrom<IEnumerable<ProductResponseDto>>(softwareResponse.Value).ToList();
        Assert.NotEmpty(software);
        Assert.All(software, product => Assert.True(product.IsApp));
        Assert.All(software, product => Assert.StartsWith("/api/products/", product.LogoFileNameBase64));

        var hardwareResponse = Assert.IsType<OkObjectResult>(await controller.GetAll(isApp: false));
        var hardware = Assert.IsAssignableFrom<IEnumerable<ProductResponseDto>>(hardwareResponse.Value).ToList();
        Assert.NotEmpty(hardware);
        Assert.All(hardware, product => Assert.False(product.IsApp));

        await AssertDetailMediaAsync(controller, hardware[0].ProductId);
        await AssertDetailMediaAsync(controller, software[0].ProductId);
    }

    private static async Task AssertDetailMediaAsync(ProductsController controller, int productId)
    {
        var detailResponse = Assert.IsType<OkObjectResult>(await controller.GetById(productId));
        var detail = Assert.IsType<ProductResponseDto>(detailResponse.Value);
        Assert.Null(detail.LogoFileNameBase64);
        Assert.Equal($"/api/products/{productId}/logo", detail.LogoUrl);
        Assert.Empty(detail.ProductPreviewImagesBase64);
        Assert.NotEmpty(detail.ProductPreviewImageUrls ?? []);

        var adminDetailResponse = Assert.IsType<OkObjectResult>(await controller.GetById(productId, includeInactive: true));
        var adminDetail = Assert.IsType<ProductResponseDto>(adminDetailResponse.Value);
        Assert.NotEmpty(Convert.FromBase64String(adminDetail.LogoFileNameBase64!));
        Assert.NotEmpty(adminDetail.ProductPreviewImagesBase64);
        Assert.All(adminDetail.ProductPreviewImagesBase64, image => Assert.NotEmpty(Convert.FromBase64String(image)));

        var logoResponse = Assert.IsType<FileContentResult>(await controller.GetProductLogo(productId));
        Assert.NotEmpty(logoResponse.FileContents);
        Assert.StartsWith("image/", logoResponse.ContentType);

        var previewUrl = detail.ProductPreviewImageUrls![0];
        var previewImageId = int.Parse(previewUrl.Split('/').Last());
        var previewResponse = Assert.IsType<FileContentResult>(
            await controller.GetProductPreviewImage(productId, previewImageId));
        Assert.NotEmpty(previewResponse.FileContents);
        Assert.StartsWith("image/", previewResponse.ContentType);
    }

    private static async Task<ServiceProvider> CreateServicesAsync()
    {
        var root = new InMemoryDatabaseRoot();
        var databaseName = $"catalog-{Guid.NewGuid():N}";
        var environment = new Mock<IHostEnvironment>();
        environment.SetupGet(x => x.ContentRootPath).Returns(AppContext.BaseDirectory);

        var services = new ServiceCollection()
            .AddSingleton(environment.Object)
            .AddDbContext<AppDbContext>(options => options.UseInMemoryDatabase(databaseName, root))
            .BuildServiceProvider();

        await using var scope = services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.EnsureCreatedAsync();
        return services;
    }

    private static async Task SeedCatalogAsync(IServiceProvider services)
    {
        await DataSeeder.SeedSoftwareProductCategoriesAsync(services);
        await DataSeeder.SeedProductsAsync(services);
        await DataSeeder.SeedSoftwareAppsAsync(services);
        await DataSeeder.SeedCatalogMediaAsync(services);
        await DataSeeder.SeedProductPlansAsync(services);
    }
}
