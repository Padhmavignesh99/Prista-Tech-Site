using API.Models;
using API.Services;
using Xunit;

namespace API.IntegrationTests;

public sealed class ProductOfferPricingTests
{
    private static readonly DateTime Now = new(2026, 9, 23, 12, 0, 0, DateTimeKind.Utc);

    [Fact]
    public void EffectivePrice_UsesOfferOnlyInsideAdvertisementWindow()
    {
        var product = new Product { IsAdvertisement = true, OfferStartUtc = Now.AddMinutes(-1), OfferEndUtc = Now.AddMinutes(1) };
        var plan = new ProductPlan { Price = 1000m, OfferPrice = 750m };

        Assert.True(ProductOfferPricing.IsActive(product, Now));
        Assert.Equal(750m, ProductOfferPricing.EffectivePrice(product, plan, Now));
        Assert.Equal(1000m, ProductOfferPricing.EffectivePrice(product, plan, Now.AddMinutes(2)));
    }

    [Fact]
    public void EffectivePrice_ReturnsNormalPrice_WhenAdvertisementIsDisabledOrOfferMissing()
    {
        var product = new Product { IsAdvertisement = false, OfferStartUtc = Now.AddMinutes(-1), OfferEndUtc = Now.AddMinutes(1) };
        Assert.Equal(1000m, ProductOfferPricing.EffectivePrice(product, new ProductPlan { Price = 1000m, OfferPrice = 750m }, Now));

        product.IsAdvertisement = true;
        Assert.Equal(1000m, ProductOfferPricing.EffectivePrice(product, new ProductPlan { Price = 1000m }, Now));
    }

    [Fact]
    public void OfferEndBoundary_IsExclusive()
    {
        var product = new Product { IsAdvertisement = true, OfferStartUtc = Now.AddHours(-1), OfferEndUtc = Now };
        Assert.False(ProductOfferPricing.IsActive(product, Now));
    }

    [Fact]
    public void Combo_total_charges_hardware_and_full_term_software_price_once()
    {
        Assert.Equal(700m, ComboOfferPricing.Total(400m, 300m));
        Assert.Equal(630m, ComboOfferPricing.Total(400m, 300m, 10m));
    }
}
