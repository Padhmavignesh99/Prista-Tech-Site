namespace API.Services;

public static class ComboOfferPricing
{
    public static decimal Total(decimal hardwarePrice, decimal softwarePrice,
        decimal? discountPercent = null)
    {
        var subtotal = hardwarePrice + softwarePrice;
        return subtotal * (1m - (discountPercent ?? 0m) / 100m);
    }
}
