import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';

import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { Product } from './models';
import { providePristaWebMcpTools, searchProductCatalog } from './web-mcp.tools';

function product(overrides: Partial<Product>): Product {
  return {
    productId: 1,
    title: 'Industrial Sensor Gateway',
    productCategoryId: 5,
    productCategoryName: 'IoT Hardware',
    whatisit: 'A connected factory gateway',
    keyFeatures: 'Reliable telemetry',
    whereisused: 'Factories',
    shippingPrice: 0,
    discountPrice: 0,
    gstTax: 18,
    price: 2500,
    sensorTypes: ['Temperature'],
    interfaceTypes: ['Modbus'],
    isHomeBanner: false,
    isSmallBanner: false,
    isAdvertisement: false,
    isOfferActive: false,
    showUserReviews: true,
    showUserReviewForm: true,
    isUpcoming: false,
    isActive: true,
    productPlans: [],
    ...overrides
  };
}

describe('WebMCP product search', () => {
  it('searches public catalog fields and emits compact agent-safe results', () => {
    const results = searchProductCatalog([
      product({ productId: 7 }),
      product({ productId: 8, title: 'Cloud Analytics', productCategoryName: 'Software', isApp: true })
    ], 'sensor modbus');

    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      productId: 7,
      title: 'Industrial Sensor Gateway',
      kind: 'product',
      currency: 'INR',
      productPath: '/products/7'
    });
    expect(results[0]).not.toHaveProperty('logoFileNameBase64');
  });

  it('excludes inactive products and respects the maximum result limit', () => {
    const products = Array.from({ length: 25 }, (_, index) => product({
      productId: index + 1,
      title: `Sensor ${String(index + 1).padStart(2, '0')}`,
      isActive: index !== 0
    }));

    const results = searchProductCatalog(products, 'sensor', 50);

    expect(results).toHaveLength(20);
    expect(results.some((item) => item.productId === 1)).toBe(false);
  });

  it('rejects an empty query instead of exposing the complete catalog', () => {
    expect(() => searchProductCatalog([product({})], '   ')).toThrow(/query/);
  });
});

describe('PristaTech WebMCP registration', () => {
  const originalModelContext = Object.getOwnPropertyDescriptor(document, 'modelContext');

  afterEach(() => {
    TestBed.resetTestingModule();
    if (originalModelContext) {
      Object.defineProperty(document, 'modelContext', originalModelContext);
    } else {
      Reflect.deleteProperty(document, 'modelContext');
    }
  });

  it('registers the five tools and executes catalog search through the existing API service', async () => {
    const registered: Array<{ name: string; execute: (args: unknown, client: { signal: AbortSignal }) => unknown }> = [];
    Object.defineProperty(document, 'modelContext', {
      configurable: true,
      value: {
        registerTool: (tool: typeof registered[number]) => {
          registered.push(tool);
          return Promise.resolve();
        }
      }
    });

    const api = {
      getProducts: () => of([product({ productId: 17 })])
    };
    TestBed.configureTestingModule({
      providers: [
        providePristaWebMcpTools(),
        { provide: ApiService, useValue: api },
        { provide: AuthService, useValue: { isAuthenticated: () => true } }
      ]
    });

    TestBed.inject(ApiService);
    await Promise.resolve();

    expect(registered.map((tool) => tool.name)).toEqual([
      'search_products',
      'get_product_details',
      'list_product_categories',
      'get_my_orders',
      'get_order_status'
    ]);

    const searchTool = registered.find((tool) => tool.name === 'search_products');
    const result = await searchTool?.execute(
      { query: 'modbus' },
      { signal: new AbortController().signal }
    );
    expect(result).toMatchObject({ count: 1, products: [{ productId: 17 }] });
  });
});
