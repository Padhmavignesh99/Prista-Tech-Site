using API.Mappers;
using API.Models;
using Xunit;

namespace API.IntegrationTests;

public class OrderDashboardMappingTests
{
    [Fact]
    public void Order_mapping_exposes_product_snapshot_and_latest_shipment_for_the_customer_dashboard()
    {
        var order = new Order
        {
            Id = 7401,
            UserId = 12,
            Status = OrderStatus.Shipped,
            PaymentStatus = PaymentStatus.Paid,
            CreatedAtUtc = new DateTime(2026, 9, 8, 10, 0, 0, DateTimeKind.Utc),
            UpdatedAtUtc = new DateTime(2026, 9, 9, 10, 0, 0, DateTimeKind.Utc),
            Items =
            [
                new OrderItem
                {
                    Id = 1,
                    OrderId = 7401,
                    ProductId = 42,
                    ProductTitle = "Industrial IoT Gateway",
                    Sku = "IOT-GW-42",
                    ProductKind = ProductKind.Physical,
                    Quantity = 2,
                    UnitPrice = 1225m,
                    DiscountAmount = 100m,
                    GstRate = 18m,
                    TaxAmount = 423m,
                    ShippingAmount = 75m
                }
            ],
            Shipments =
            [
                new Shipment
                {
                    Id = 9,
                    OrderId = 7401,
                    Carrier = "Blue Dart",
                    TrackingNumber = "BD123",
                    Status = ShipmentStatus.InTransit,
                    DispatchedAtUtc = new DateTime(2026, 9, 9, 8, 0, 0, DateTimeKind.Utc),
                    UpdatedAtUtc = new DateTime(2026, 9, 9, 10, 0, 0, DateTimeKind.Utc)
                }
            ]
        };

        var dto = order.ToDto();

        var item = Assert.Single(dto.Items);
        Assert.Equal("Industrial IoT Gateway", item.ProductTitle);
        Assert.Equal("IOT-GW-42", item.Sku);
        Assert.Equal("Physical", item.ProductKind);
        Assert.Equal("/api/products/42/logo", item.ProductLogoUrl);
        Assert.Equal(100m, item.DiscountAmount);
        Assert.Equal(18m, item.GstRate);
        Assert.Equal(423m, item.TaxAmount);
        Assert.Equal(75m, item.ShippingAmount);

        var shipment = Assert.Single(dto.Shipments!);
        Assert.Equal("Blue Dart", shipment.Carrier);
        Assert.Equal("BD123", shipment.TrackingNumber);
        Assert.Equal("InTransit", shipment.Status);
    }
}
