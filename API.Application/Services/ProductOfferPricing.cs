using API.Models;

namespace API.Services;

public static class ProductOfferPricing
{
    public static bool IsActive(Product product, DateTime utcNow) =>
        product.IsAdvertisement &&
        product.OfferStartUtc.HasValue &&
        product.OfferEndUtc.HasValue &&
        product.OfferStartUtc.Value <= utcNow &&
        utcNow < product.OfferEndUtc.Value;

    public static decimal EffectivePrice(Product product, ProductPlan plan, DateTime utcNow) =>
        IsActive(product, utcNow) && plan.OfferPrice.HasValue ? plan.OfferPrice.Value : plan.Price;

    public static decimal EffectivePrice(Product product, decimal normalPrice, decimal? offerPrice, DateTime utcNow) =>
        IsActive(product, utcNow) && offerPrice.HasValue ? offerPrice.Value : normalPrice;
}
