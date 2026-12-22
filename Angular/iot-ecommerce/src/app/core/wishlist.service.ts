import { applicationStorage } from './application-storage';
import { Injectable, computed, signal } from '@angular/core';
import { toImageDataUrl } from './image-data-url';
import { ComboOffer, Product } from './models';

export interface WishlistItem {
  productId: number;
  title: string;
  price: number;
  imageUrl?: string;
  comboOfferId?: number;
  offerEndUtc?: string;
  softwareProductId?: number;
  softwarePlanId?: number;
  softwareTitle?: string;
  hardwarePrice?: number;
  softwarePrice?: number;
  discountPercent?: number;
  durationInMonths?: number;
  shippingPrice?: number;
  gstTax?: number;
  comboItems?: Array<{ productId: number; productPlanId?: number; isSoftware?: boolean; isGroupPlan?: boolean; name: string; price: number; durationInMonths?: number; shippingPrice?: number; gstTax?: number; imageUrl?: string }>;
}

@Injectable({ providedIn: 'root' })
export class WishlistService {
  private readonly storageKey = 'wishlist:v1';
  private readonly itemsSignal = signal<WishlistItem[]>([]);
  private expiryTimer?: ReturnType<typeof setTimeout>;

  readonly items = computed(() => this.itemsSignal());
  readonly totalItems = computed(() => this.itemsSignal().length);

  addItem(product: Product): void {
    if (!product?.productId) return;
    const items = [...this.itemsSignal()];
    if (items.some((item) => item.productId === product.productId && !item.comboOfferId)) return;
    items.push({
      productId: product.productId,
      title: product.title,
      price: product.price,
      imageUrl: toImageDataUrl(product.logoFileNameBase64) || undefined
    });
    this.setItems(items);
  }

  addComboOffer(offer: ComboOffer): void {
    const items = [...this.itemsSignal()];
    if (items.some((item) => item.comboOfferId === offer.id)) return;
    const subtotal = Number(offer.hardwarePrice) + Number(offer.softwarePrice);
    items.push({
      productId: offer.hardwareProductId,
      title: `${offer.hardwareTitle} + ${offer.softwareTitle}`,
      price: subtotal * (1 - Number(offer.discountPercent || 0) / 100),
      imageUrl: toImageDataUrl(offer.hardwareLogoFileNameBase64) || undefined,
      comboOfferId: offer.id,
      offerEndUtc: offer.offerEndUtc,
      softwareProductId: offer.softwareProductId,
      softwarePlanId: offer.softwarePlanId,
      softwareTitle: offer.softwareTitle,
      hardwarePrice: Number(offer.hardwarePrice),
      softwarePrice: Number(offer.softwarePrice),
      discountPercent: Number(offer.discountPercent || 0),
      durationInMonths: offer.durationInMonths,
      shippingPrice: Number(offer.hardwareShippingPrice || 0),
      gstTax: Number(offer.hardwareGstTax || 0)
      , comboItems: [
        ...(offer.hardwareItems || []).map(item => ({ productId: item.productId, name: item.title, price: Number(item.price), shippingPrice: item.shippingPrice, gstTax: item.gstTax, imageUrl: toImageDataUrl(item.logoFileNameBase64) || undefined })),
        ...(offer.softwareItems || []).map(item => ({ productId: item.productId, productPlanId: item.productPlanId, isSoftware: true, isGroupPlan: item.planType === 'Group', name: item.title, price: Number(item.price), durationInMonths: item.durationInMonths }))
      ]
    });
    this.setItems(items);
  }

  remove(productId: number, comboOfferId?: number): void {
    this.setItems(this.itemsSignal().filter((item) => comboOfferId
      ? item.comboOfferId !== comboOfferId
      : item.productId !== productId || item.comboOfferId != null));
  }

  clear(): void { this.setItems([]); }

  addItems(incoming: WishlistItem[]): void {
    const items = [...this.itemsSignal()];
    for (const item of incoming) {
      if (!item?.productId || !item.title || items.some((current) => current.productId === item.productId && !current.comboOfferId)) continue;
      items.push({ productId: item.productId, title: item.title, price: Number(item.price) || 0, imageUrl: item.imageUrl });
    }
    this.setItems(items);
  }

  private setItems(items: WishlistItem[]): void {
    const activeItems = this.withoutExpiredOffers(items);
    this.itemsSignal.set(activeItems);
    this.persist(activeItems);
    this.scheduleExpiryCleanup(activeItems);
  }

  private persist(items: WishlistItem[]): void {
    if (typeof window === 'undefined') return;
    try { applicationStorage.setItem(this.storageKey, JSON.stringify(items)); } catch { /* ignore */ }
  }

  private readonly stopRestore = applicationStorage.onRestore(() => this.restoreItems());

  constructor() {
    this.restoreItems();
  }

  ngOnDestroy(): void {
    this.stopRestore();
    if (this.expiryTimer) clearTimeout(this.expiryTimer);
  }

  private restoreItems(): void {
    this.itemsSignal.set([]);
    if (typeof window === 'undefined') return;
    try {
      const raw = applicationStorage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      const restored: WishlistItem[] = parsed.map((item) => ({
        productId: Number(item.productId), title: String(item.title ?? ''), price: Number(item.price) || 0,
        imageUrl: item.imageUrl, comboOfferId: this.optionalNumber(item.comboOfferId),
        offerEndUtc: item.offerEndUtc ? String(item.offerEndUtc) : undefined,
        softwareProductId: this.optionalNumber(item.softwareProductId), softwarePlanId: this.optionalNumber(item.softwarePlanId),
        softwareTitle: item.softwareTitle ? String(item.softwareTitle) : undefined,
        hardwarePrice: this.optionalNumber(item.hardwarePrice), softwarePrice: this.optionalNumber(item.softwarePrice),
        discountPercent: this.optionalNumber(item.discountPercent), durationInMonths: this.optionalNumber(item.durationInMonths),
        shippingPrice: this.optionalNumber(item.shippingPrice), gstTax: this.optionalNumber(item.gstTax),
        comboItems: Array.isArray(item.comboItems) ? item.comboItems : undefined
      })).filter((item) => Number.isFinite(item.productId) && item.productId > 0 && item.title);
      this.setItems(restored);
    } catch { /* ignore restore errors */ }
  }

  private withoutExpiredOffers(items: WishlistItem[]): WishlistItem[] {
    const now = Date.now();
    return items.filter((item) => {
      if (!item.comboOfferId) return true;
      const end = new Date(item.offerEndUtc || '').getTime();
      return Number.isFinite(end) && end > now;
    });
  }

  private scheduleExpiryCleanup(items: WishlistItem[]): void {
    if (this.expiryTimer) clearTimeout(this.expiryTimer);
    const nextExpiry = items.filter((item) => item.comboOfferId && item.offerEndUtc)
      .map((item) => new Date(item.offerEndUtc!).getTime())
      .filter((time) => Number.isFinite(time) && time > Date.now()).sort((a, b) => a - b)[0];
    if (!nextExpiry) return;
    this.expiryTimer = setTimeout(() => this.setItems(this.itemsSignal()), Math.min(nextExpiry - Date.now() + 50, 2_147_000_000));
  }

  private optionalNumber(value: unknown): number | undefined {
    const parsed = Number(value);
    return value !== null && value !== undefined && value !== '' && Number.isFinite(parsed) ? parsed : undefined;
  }
}
