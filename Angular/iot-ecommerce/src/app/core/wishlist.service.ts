import { Injectable, computed, signal } from '@angular/core';
import { toImageDataUrl } from './image-data-url';
import { Product } from './models';

export interface WishlistItem {
  productId: number;
  title: string;
  price: number;
  imageUrl?: string;
}

@Injectable({ providedIn: 'root' })
export class WishlistService {
  private readonly storageKey = 'wishlist:v1';
  private readonly itemsSignal = signal<WishlistItem[]>([]);

  readonly items = computed(() => this.itemsSignal());
  readonly totalItems = computed(() => this.itemsSignal().length);

  addItem(product: Product): void {
    if (!product?.productId) return;
    const items = [...this.itemsSignal()];
    if (items.find((i) => i.productId === product.productId)) return;

    const imageUrl = toImageDataUrl(product.logoFileNameBase64) || undefined;

    items.push({
      productId: product.productId,
      title: product.title,
      price: product.price,
      imageUrl
    });
    this.setItems(items);
  }

  remove(productId: number): void {
    this.setItems(this.itemsSignal().filter((i) => i.productId !== productId));
  }

  clear(): void {
    this.setItems([]);
  }

  addItems(incoming: WishlistItem[]): void {
    const items = [...this.itemsSignal()];
    for (const item of incoming) {
      if (!item?.productId || !item.title || items.some((current) => current.productId === item.productId)) continue;
      items.push({ productId: item.productId, title: item.title, price: Number(item.price) || 0, imageUrl: item.imageUrl });
    }
    this.setItems(items);
  }

  private setItems(items: WishlistItem[]): void {
    this.itemsSignal.set(items);
    this.persist(items);
  }

  private persist(items: WishlistItem[]): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify(items));
    } catch {
      // ignore
    }
  }

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(this.storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const restored = parsed
              .map((item) => ({
                productId: Number(item.productId),
                title: String(item.title ?? ''),
                price: Number(item.price) || 0,
                imageUrl: item.imageUrl
              }))
              .filter((i) => Number.isFinite(i.productId) && i.productId > 0 && i.title);
            if (restored.length > 0) {
              this.itemsSignal.set(restored);
            }
          }
        }
      } catch {
        // ignore restore errors
      }
    }
  }
}
