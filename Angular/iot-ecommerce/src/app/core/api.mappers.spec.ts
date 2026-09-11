import { describe, expect, it } from 'vitest';
import { mapOrders, mapProduct } from './api.mappers';

describe('product API mapping', () => {
  it('maps logo and preview image URLs from a product detail response', () => {
    const product = mapProduct({
      productId: 42,
      title: 'Connected Sensor',
      productCategoryId: 1,
      productCategoryName: 'Manufacturing',
      whatisit: 'Sensor',
      keyFeatures: 'Connected',
      whereisused: 'Factory',
      logoUrl: '/api/products/42/logo',
      productPreviewImageUrls: [
        '/api/products/42/preview-images/7',
        '/api/products/42/preview-images/8'
      ]
    });

    expect(product.logoUrl).toBe('/api/products/42/logo');
    expect(product.productPreviewImageUrls).toEqual([
      '/api/products/42/preview-images/7',
      '/api/products/42/preview-images/8'
    ]);
  });
});

describe('order API mapping', () => {
  it('maps the product snapshot and shipment fields used by the order dashboard', () => {
    const [order] = mapOrders([{
      Id: 7401,
      UserId: '12',
      ShippingAddress: 'Chennai',
      SubtotalAmount: 2450,
      ShippingPrice: 0,
      DiscountPrice: 0,
      TotalAmount: 2450,
      Status: 'Shipped',
      PaymentStatus: 'Paid',
      CreatedAtUtc: '2026-09-08T10:00:00Z',
      UpdatedAtUtc: '2026-09-09T10:00:00Z',
      Items: [{
        Id: 1,
        OrderId: 7401,
        ProductId: 42,
        Quantity: 2,
        UnitPrice: 1225,
        ProductTitle: 'Industrial IoT Gateway',
        Sku: 'IOT-GW-42',
        ProductKind: 'Physical',
        ProductLogoUrl: '/api/products/42/logo'
      }],
      Shipments: [{
        Id: 9,
        Carrier: 'Blue Dart',
        TrackingNumber: 'BD123',
        Status: 'InTransit',
        DispatchedAtUtc: '2026-09-09T08:00:00Z',
        UpdatedAtUtc: '2026-09-09T10:00:00Z'
      }]
    }]);

    expect(order.status).toBe(3);
    expect(order.paymentStatus).toBe(2);
    expect(order.items[0]).toMatchObject({
      productTitle: 'Industrial IoT Gateway',
      sku: 'IOT-GW-42',
      productKind: 'Physical',
      productLogoUrl: '/api/products/42/logo'
    });
    expect(order.shipments[0]).toMatchObject({ carrier: 'Blue Dart', trackingNumber: 'BD123' });
  });
});
