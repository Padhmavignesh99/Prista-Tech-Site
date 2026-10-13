import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideExperimentalWebMcpTools,
  WebMcpClient
} from '@angular/core';
import { Observable, Subscription } from 'rxjs';

import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { Order, Product, ProductCategory } from './models';

const DEFAULT_SEARCH_LIMIT = 10;
const MAX_SEARCH_LIMIT = 20;
const DEFAULT_ORDER_LIMIT = 10;
const MAX_ORDER_LIMIT = 20;

type SearchProductsArgs = { query: string; limit?: number };
type ProductIdArgs = { productId: number };
type ListCategoriesArgs = { type?: 'product' | 'software' | 'all' };
type ListOrdersArgs = { limit?: number };
type OrderIdArgs = { orderId: number };

/** Registers PristaTech's read-only browser tools when WebMCP is available. */
export function providePristaWebMcpTools(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideExperimentalWebMcpTools([{
      name: 'search_products',
      description: 'Search the active PristaTech product catalog by product name, category, description, sensor type, or interface type.',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', minLength: 1, maxLength: 100, description: 'Words to search for in the product catalog.' },
          limit: { type: 'integer', minimum: 1, maximum: MAX_SEARCH_LIMIT, default: DEFAULT_SEARCH_LIMIT }
        },
        required: ['query'],
        additionalProperties: false
      } as const,
      execute: async (args: SearchProductsArgs, client: WebMcpClient) => {
        const api = inject(ApiService);
        const products = await firstValueFromAbortable(api.getProducts(), client.signal);
        const results = searchProductCatalog(products, args.query, args.limit);
        return { query: args.query.trim(), count: results.length, products: results };
      }
    }]),
    provideExperimentalWebMcpTools([{
      name: 'get_product_details',
      description: 'Get current public catalog details and pricing for one PristaTech product by its numeric product ID.',
      inputSchema: {
        type: 'object',
        properties: {
          productId: { type: 'integer', minimum: 1, description: 'The product ID returned by search_products.' }
        },
        required: ['productId'],
        additionalProperties: false
      } as const,
      execute: async (args: ProductIdArgs, client: WebMcpClient) => {
        const productId = requirePositiveInteger(args.productId, 'productId');
        const product = await firstValueFromAbortable(inject(ApiService).getProductById(productId), client.signal);
        return toProductDetails(product);
      }
    }]),
    provideExperimentalWebMcpTools([{
      name: 'list_product_categories',
      description: 'List active PristaTech hardware or software product categories.',
      inputSchema: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['product', 'software', 'all'],
            default: 'all',
            description: 'Limit results to hardware products, software products, or all categories.'
          }
        },
        additionalProperties: false
      } as const,
      execute: async (args: ListCategoriesArgs, client: WebMcpClient) => {
        const categories = await firstValueFromAbortable(inject(ApiService).getProductCategories(), client.signal);
        const type = args.type ?? 'all';
        const matches = categories
          .filter((category) => category.isActive !== false)
          .filter((category) => type === 'all' || normalizeCategoryType(category.type) === type)
          .map(toCategorySummary);
        return { type, count: matches.length, categories: matches };
      }
    }]),
    provideExperimentalWebMcpTools([{
      name: 'get_my_orders',
      description: 'List recent orders belonging to the currently signed-in PristaTech customer. Requires an authenticated session.',
      inputSchema: {
        type: 'object',
        properties: {
          limit: { type: 'integer', minimum: 1, maximum: MAX_ORDER_LIMIT, default: DEFAULT_ORDER_LIMIT }
        },
        additionalProperties: false
      } as const,
      execute: async (args: ListOrdersArgs, client: WebMcpClient) => {
        requireAuthenticated(inject(AuthService));
        const orders = await firstValueFromAbortable(inject(ApiService).getMyOrders(), client.signal);
        const limit = clampInteger(args.limit, DEFAULT_ORDER_LIMIT, 1, MAX_ORDER_LIMIT);
        const recentOrders = orders.slice(0, limit).map(toOrderSummary);
        return { count: recentOrders.length, orders: recentOrders };
      }
    }]),
    provideExperimentalWebMcpTools([{
      name: 'get_order_status',
      description: 'Get status, payment, shipment, and item details for an order owned by the currently signed-in customer.',
      inputSchema: {
        type: 'object',
        properties: {
          orderId: { type: 'integer', minimum: 1, description: 'The order ID returned by get_my_orders.' }
        },
        required: ['orderId'],
        additionalProperties: false
      } as const,
      execute: async (args: OrderIdArgs, client: WebMcpClient) => {
        requireAuthenticated(inject(AuthService));
        const orderId = requirePositiveInteger(args.orderId, 'orderId');
        const order = await firstValueFromAbortable(inject(ApiService).getOrderById(orderId), client.signal);
        return toOrderDetails(order);
      }
    }])
  ]);
}

export function searchProductCatalog(products: Product[], query: string, requestedLimit?: number) {
  const normalizedQuery = String(query ?? '').trim().toLocaleLowerCase();
  if (!normalizedQuery) {
    throw new Error('query must contain at least one non-whitespace character.');
  }

  const terms = normalizedQuery.split(/\s+/).filter(Boolean);
  const limit = clampInteger(requestedLimit, DEFAULT_SEARCH_LIMIT, 1, MAX_SEARCH_LIMIT);

  return products
    .filter((product) => product.isActive !== false)
    .map((product) => ({ product, score: productSearchScore(product, terms) }))
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score || left.product.title.localeCompare(right.product.title))
    .slice(0, limit)
    .map(({ product }) => toProductSummary(product));
}

function productSearchScore(product: Product, terms: string[]): number {
  const title = product.title.toLocaleLowerCase();
  const category = product.productCategoryName.toLocaleLowerCase();
  const searchable = [
    title,
    category,
    product.shortDescription,
    product.productDescription,
    product.whatisit,
    ...(product.sensorTypes ?? []),
    ...(product.interfaceTypes ?? [])
  ].filter(Boolean).join(' ').toLocaleLowerCase();

  if (!terms.every((term) => searchable.includes(term))) return 0;
  return terms.reduce((score, term) => score + (title.includes(term) ? 4 : 0) + (category.includes(term) ? 2 : 1), 0);
}

function toProductSummary(product: Product) {
  return {
    productId: product.productId,
    title: product.title,
    category: product.productCategoryName,
    kind: product.isApp ? 'software' : 'product',
    shortDescription: truncate(product.shortDescription || product.whatisit, 500),
    price: product.price,
    discountPrice: product.discountPrice || undefined,
    currency: 'INR',
    isUpcoming: product.isUpcoming,
    productPath: `/products/${product.productId}`
  };
}

function toProductDetails(product: Product) {
  return {
    ...toProductSummary(product),
    description: truncate(product.productDescription || product.whatisit, 2000),
    keyFeatures: truncate(product.keyFeatures, 2000),
    whereUsed: truncate(product.whereisused, 1500),
    sensorTypes: (product.sensorTypes ?? []).slice(0, 30),
    interfaceTypes: (product.interfaceTypes ?? []).slice(0, 30),
    shippingPrice: product.shippingPrice,
    gstRate: product.gstTax,
    plans: (product.productPlans ?? []).filter((plan) => plan.isActive !== false).slice(0, 20).map((plan) => ({
      productPlanId: plan.productPlanId,
      planType: plan.planType,
      durationInMonths: plan.durationInMonths,
      licenses: plan.noOfLicensesAssigned,
      price: plan.price,
      effectivePrice: plan.effectivePrice,
      currency: 'INR',
      freePlan: plan.freePlan,
      planPoints: (plan.planPoints ?? []).slice(0, 20)
    }))
  };
}

function toCategorySummary(category: ProductCategory) {
  return {
    categoryId: category.productCategoryId,
    title: category.title,
    type: normalizeCategoryType(category.type),
    summary: truncate(category.whatWeOffer, 750),
    catalogPath: `/categories?type=${normalizeCategoryType(category.type)}`
  };
}

function normalizeCategoryType(value: string): 'product' | 'software' {
  return value.trim().toLocaleLowerCase() === 'software' ? 'software' : 'product';
}

function toOrderSummary(order: Order) {
  return {
    orderId: order.id,
    createdAtUtc: order.createdAtUtc,
    updatedAtUtc: order.updatedAtUtc,
    status: orderStatusLabel(order.status),
    statusCode: order.status,
    paymentStatus: paymentStatusLabel(order.paymentStatus),
    paymentStatusCode: order.paymentStatus,
    totalAmount: order.totalAmount,
    currency: 'INR',
    itemCount: order.items.reduce((total, item) => total + item.quantity, 0),
    orderPath: `/my-orders?orderId=${order.id}`
  };
}

function toOrderDetails(order: Order) {
  return {
    ...toOrderSummary(order),
    subtotalAmount: order.subtotalAmount,
    shippingPrice: order.shippingPrice,
    discountPrice: order.discountPrice,
    items: order.items.map((item) => ({
      productId: item.productId,
      title: item.productTitle,
      sku: item.sku,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      planType: item.planType
    })),
    shipments: order.shipments.map((shipment) => ({
      carrier: shipment.carrier,
      trackingNumber: shipment.trackingNumber,
      status: shipment.status,
      dispatchedAtUtc: shipment.dispatchedAtUtc,
      deliveredAtUtc: shipment.deliveredAtUtc,
      updatedAtUtc: shipment.updatedAtUtc
    }))
  };
}

function orderStatusLabel(status: number): string {
  return ({ 1: 'Pending', 2: 'Confirmed', 3: 'In Transit', 4: 'Delivered', 5: 'Cancelled', 6: 'Returned' } as Record<number, string>)[status] ?? 'Unknown';
}

function paymentStatusLabel(status: number): string {
  return ({ 1: 'Pending', 2: 'Paid', 3: 'Failed', 4: 'Refunded' } as Record<number, string>)[status] ?? 'Unknown';
}

function requireAuthenticated(auth: AuthService): void {
  if (!auth.isAuthenticated()) {
    throw new Error('Authentication required. Sign in to PristaTech before using this tool.');
  }
}

function requirePositiveInteger(value: number, fieldName: string): number {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${fieldName} must be a positive integer.`);
  }
  return value;
}

function clampInteger(value: number | undefined, fallback: number, minimum: number, maximum: number): number {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value)) throw new Error('limit must be an integer.');
  return Math.min(maximum, Math.max(minimum, value));
}

function truncate(value: string | undefined, maxLength: number): string | undefined {
  const text = value?.trim();
  if (!text) return undefined;
  return text.length <= maxLength ? text : `${text.slice(0, maxLength - 1)}…`;
}

function firstValueFromAbortable<T>(source: Observable<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    return Promise.reject(signal.reason ?? new DOMException('The tool call was cancelled.', 'AbortError'));
  }

  return new Promise<T>((resolve, reject) => {
    let subscription: Subscription | undefined;
    const cleanup = () => signal.removeEventListener('abort', onAbort);
    const onAbort = () => {
      subscription?.unsubscribe();
      cleanup();
      reject(signal.reason ?? new DOMException('The tool call was cancelled.', 'AbortError'));
    };

    signal.addEventListener('abort', onAbort, { once: true });
    subscription = source.subscribe({
      next: (value) => {
        cleanup();
        subscription?.unsubscribe();
        resolve(value);
      },
      error: (error) => {
        cleanup();
        reject(error);
      },
      complete: () => {
        cleanup();
        reject(new Error('The API completed without returning data.'));
      }
    });
  });
}
