using API.Data;
using API.DTOs;
using API.Models;
using API.Presentation.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace API.IntegrationTests;

public sealed class CommerceFoundationTests
{
    private static AppDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer("Server=(localdb)\\MSSQLLocalDB;Database=PristaCommerceModelTests;Trusted_Connection=True")
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public async Task Group_plan_quotes_are_routed_to_the_existing_group_license_process()
    {
        await using var db = CreateContext();
        var service = new CommerceQuoteService(db);
        var result = await service.CreateQuote(42, new CreateCheckoutQuoteRequest
        {
            Items = [new CreateCheckoutQuoteItemRequest { ProductId = 1, ProductPlanId = 2, Quantity = 10, IsGroupPlan = true }]
        }, CancellationToken.None);

        Assert.Equal(409, result.StatusCode);
        Assert.Equal("group_license_flow_required", result.Code);
    }

    [Fact]
    public async Task Incomplete_combo_link_is_rejected_before_checkout()
    {
        await using var db = CreateContext();
        var service = new CommerceQuoteService(db);
        var result = await service.CreateQuote(42, new CreateCheckoutQuoteRequest
        {
            Items = [new CreateCheckoutQuoteItemRequest { ProductId = 1, Quantity = 1, ComboOfferId = 3 }]
        }, CancellationToken.None);

        Assert.Equal(400, result.StatusCode);
        Assert.Equal("invalid_combo", result.Code);
    }

    [Fact]
    public void Combo_offer_code_and_components_are_unique()
    {
        using var db = CreateContext();
        var entity = db.Model.FindEntityType(typeof(ComboOffer))!;
        Assert.Contains(entity.GetIndexes(), x => x.IsUnique && x.Properties.Select(p => p.Name)
            .SequenceEqual([nameof(ComboOffer.Code)]));
        var hardware = db.Model.FindEntityType(typeof(ComboOfferHardwareItem))!;
        Assert.Contains(hardware.GetIndexes(), x => x.IsUnique && x.Properties.Select(p => p.Name)
            .SequenceEqual([nameof(ComboOfferHardwareItem.ComboOfferId), nameof(ComboOfferHardwareItem.ProductId)]));
    }

    [Fact]
    public void Combo_offer_has_component_prices_and_optional_discount()
    {
        using var db = CreateContext();
        var entity = db.Model.FindEntityType(typeof(ComboOffer))!;

        Assert.False(entity.FindProperty(nameof(ComboOffer.HardwarePrice))!.IsNullable);
        Assert.False(entity.FindProperty(nameof(ComboOffer.SoftwarePrice))!.IsNullable);
        Assert.True(entity.FindProperty(nameof(ComboOffer.DiscountPercent))!.IsNullable);
        Assert.False(entity.FindProperty(nameof(ComboOffer.OfferStartUtc))!.IsNullable);
        Assert.False(entity.FindProperty(nameof(ComboOffer.OfferEndUtc))!.IsNullable);
        Assert.Contains(entity.GetIndexes(), x => x.Properties.Select(p => p.Name).SequenceEqual([
            nameof(ComboOffer.IsActive), nameof(ComboOffer.OfferStartUtc), nameof(ComboOffer.OfferEndUtc)]));
    }

    [Fact]
    public void Inventory_uses_sql_rowversion_for_concurrency()
    {
        using var db = CreateContext();
        var property = db.Model.FindEntityType(typeof(InventoryItem))!.FindProperty(nameof(InventoryItem.RowVersion));
        Assert.NotNull(property);
        Assert.True(property!.IsConcurrencyToken);
        Assert.Equal(Microsoft.EntityFrameworkCore.Metadata.ValueGenerated.OnAddOrUpdate, property.ValueGenerated);
    }

    [Fact]
    public void Payment_and_order_idempotency_keys_are_unique()
    {
        using var db = CreateContext();
        var receipt = db.Model.FindEntityType(typeof(WebhookReceipt))!;
        var receiptIndex = Assert.Single(receipt.GetIndexes(), x =>
            x.Properties.Select(p => p.Name).SequenceEqual([nameof(WebhookReceipt.Provider), nameof(WebhookReceipt.EventKey)]));
        var order = db.Model.FindEntityType(typeof(Order))!;
        var orderIndex = Assert.Single(order.GetIndexes(), x =>
            x.Properties.Select(p => p.Name).SequenceEqual([nameof(Order.UserId), nameof(Order.IdempotencyKey)]));

        Assert.True(receiptIndex.IsUnique);
        Assert.True(orderIndex.IsUnique);
    }

    [Fact]
    public void Promotion_can_be_redeemed_only_once_per_order()
    {
        using var db = CreateContext();
        var entity = db.Model.FindEntityType(typeof(PromotionRedemption))!;
        var index = Assert.Single(entity.GetIndexes(), x =>
            x.Properties.Count == 1 && x.Properties[0].Name == nameof(PromotionRedemption.OrderId));
        Assert.True(index.IsUnique);
    }
}
