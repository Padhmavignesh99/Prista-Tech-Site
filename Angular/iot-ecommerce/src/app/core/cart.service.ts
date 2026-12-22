import { applicationStorage } from './application-storage';
import { Injectable, computed, signal } from '@angular/core';

export interface CartItem {
  comboOfferId?: number;
  comboLinkId?: string;
  comboTitle?: string;
  comboDiscountPercent?: number;
  lineKey: string;
  productId: number;
  isSoftware?: boolean;
  isGroupPlan?: boolean;
  productPlanId?: number;
  planName?: string;
  durationInMonths?: number;
  name: string;
  price: number;
  quantity: number;
  shippingPrice?: number;
  discountPrice?: number;
  gstTax?: number;
  imageUrl?: string;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly storageKey = 'cart:v1';
  private readonly itemsSignal = signal<CartItem[]>([]);

  readonly items = computed(() => this.itemsSignal());
  readonly totalItems = computed(() => {
    const comboLinks = new Set<string>();
    return this.itemsSignal().reduce((sum, item) => {
      if (!item.comboLinkId) return sum + item.quantity;
      if (comboLinks.has(item.comboLinkId)) return sum;
      comboLinks.add(item.comboLinkId);
      return sum + 1;
    }, 0);
  });
  readonly subtotalAmount = computed(() =>
    this.itemsSignal().reduce((sum, i) => sum + i.price * i.quantity, 0)
  );
  readonly shippingPrice = computed(() =>
    this.itemsSignal().reduce((sum, i) => sum + this.toNonNegative(i.shippingPrice) * i.quantity, 0)
  );
  readonly gstTotal = computed(() =>
    this.itemsSignal().reduce((sum, i) => sum + (i.price * i.quantity * this.toNonNegative(i.gstTax)) / 100, 0)
  );
  readonly discountTotal = computed(() =>
    this.itemsSignal().reduce((sum, i) => sum + (i.price * i.quantity * this.toNonNegative(i.comboDiscountPercent ?? i.discountPrice)) / 100, 0)
  );
  readonly totalAmount = computed(() => this.subtotalAmount() + this.shippingPrice() + this.gstTotal() - this.discountTotal());

  addItem(item: Omit<CartItem, 'quantity' | 'lineKey'>, quantity = 1): void {
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return;
    }

    let items = [...this.itemsSignal()];
    const lineKey = this.resolveLineKey(item.productId, item.productPlanId, item.isGroupPlan);
    const normalizedShipping = this.toNonNegative(item.shippingPrice);
    const normalizedDiscount = this.toNonNegative(item.discountPrice);
    const normalizedGst = this.toNonNegative(item.gstTax);
    const isSoftwarePlan = this.isSoftwareLike(item);

    if (isSoftwarePlan) {
      items = items.filter((i) =>
        !!i.comboLinkId ||
        Number(i.productId) !== Number(item.productId) ||
        !this.isSoftwareLike(i) ||
        (i.isGroupPlan === true) !== (item.isGroupPlan === true)
      );
    }

    const existing = isSoftwarePlan ? undefined : items.find((i) => i.lineKey === lineKey);

    if (existing) {
      existing.quantity += qty;
      existing.shippingPrice = normalizedShipping;
      existing.discountPrice = normalizedDiscount;
      existing.gstTax = normalizedGst;
      this.setItems(items);
      return;
    }

    this.setItems([
      ...items,
      {
        lineKey,
        ...item,
        shippingPrice: normalizedShipping,
        discountPrice: normalizedDiscount,
        gstTax: normalizedGst,
        quantity: qty
      }
    ]);
  }

  addCombo(hardware: Omit<CartItem, 'quantity' | 'lineKey'>, software: Omit<CartItem, 'quantity' | 'lineKey'>,
    offerId: number, discountPercent: number, comboTitle?: string): void {
    this.addComboItems([hardware, software], offerId, discountPercent, comboTitle);
  }

  addComboItems(comboItems: Array<Omit<CartItem, 'quantity' | 'lineKey'>>, offerId: number, discountPercent: number, comboTitle?: string): void {
    if (!comboItems.length) return;
    const link = crypto.randomUUID();
    const normalizedTitle = comboTitle?.trim() || comboItems.map(item => item.name).join(' + ');
    const common = { comboOfferId: offerId, comboLinkId: link, comboTitle: normalizedTitle, comboDiscountPercent: discountPercent };
    this.setItems([...this.itemsSignal(), ...comboItems.map((item, index) => ({
      ...item, ...common, quantity: 1, lineKey: `${link}:combo:${index}`
    }))]);
  }

  increment(target: string | number): void {
    const items = [...this.itemsSignal()];
    const existing = items.find((i) => this.matchesTarget(i, target));
    if (!existing) {
      return;
    }

    if (existing.comboLinkId) return;

    existing.quantity += 1;
    this.setItems(items);
  }

  decrement(target: string | number): void {
    const items = [...this.itemsSignal()];
    const existing = items.find((i) => this.matchesTarget(i, target));
    if (!existing) {
      return;
    }

    if (existing.comboLinkId) return;

    if (existing.quantity <= 1) {
      this.remove(target);
      return;
    }

    existing.quantity -= 1;
    this.setItems(items);
  }

  remove(target: string | number): void {
    const link = this.itemsSignal().find(i => this.matchesTarget(i, target))?.comboLinkId;
    this.setItems(link
      ? this.itemsSignal().filter(item => item.comboLinkId !== link)
      : this.itemsSignal().filter(item => !this.matchesTarget(item, target)));
  }

  clear(): void {
    this.setItems([]);
  }

  private toNonNegative(value?: number): number {
    const next = Number(value);
    return Number.isFinite(next) && next > 0 ? next : 0;
  }

  private resolveLineKey(productId: number, productPlanId?: number, isGroupPlan?: boolean): string {
    const planScope = isGroupPlan === true ? 'group' : 'individual';
    return Number.isFinite(productPlanId) && Number(productPlanId) > 0
      ? `${Number(productId)}:${Number(productPlanId)}:${planScope}`
      : `${Number(productId)}`;
  }

  private isSoftwareLike(item: Pick<CartItem, 'isSoftware' | 'productPlanId' | 'durationInMonths' | 'planName'>): boolean {
    return item.isSoftware === true
      || (Number.isFinite(Number(item.productPlanId)) && Number(item.productPlanId) > 0)
      || (Number.isFinite(Number(item.durationInMonths)) && Number(item.durationInMonths) > 0)
      || !!item.planName;
  }

  private matchesTarget(item: CartItem, target: string | number): boolean {
    if (typeof target === 'string') {
      return item.lineKey === target;
    }
    return item.productId === target;
  }

  private setItems(items: CartItem[]): void {
    this.itemsSignal.set(items);
    this.persist(items);
  }

  private persist(items: CartItem[]): void {
    if (typeof window === 'undefined') return;
    try {
      applicationStorage.setItem(this.storageKey, JSON.stringify(items));
    } catch {
      // ignore storage failures
    }
  }

  private readonly stopRestore = applicationStorage.onRestore(() => this.restoreItems());

  constructor() {
    this.restoreItems();
  }

  ngOnDestroy(): void {
    this.stopRestore();
  }

  private restoreItems(): void {
    this.itemsSignal.set([]);
    if (typeof window !== 'undefined') {
      try {
        const raw = applicationStorage.getItem(this.storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const validLinks = new Set<string>(parsed.filter((x: CartItem) => x.comboLinkId)
              .map((x: CartItem) => x.comboLinkId!)
              .filter((link: string) => parsed.filter((x: CartItem) => x.comboLinkId === link).length >= 2));
            const restored = parsed
              .filter((item: CartItem) => !item.comboLinkId || validLinks.has(item.comboLinkId))
              .map((item) => ({
                lineKey: typeof item.lineKey === 'string' && item.lineKey ? item.lineKey : this.resolveLineKey(Number(item.productId), Number(item.productPlanId), item.isGroupPlan === true),
                comboOfferId: item.comboOfferId,
                comboLinkId: item.comboLinkId,
                comboTitle: typeof item.comboTitle === 'string' && item.comboTitle.trim() ? item.comboTitle.trim() : undefined,
                comboDiscountPercent: item.comboDiscountPercent,
                productId: Number(item.productId),
                isSoftware: item.isSoftware === true,
                isGroupPlan: item.isGroupPlan === true,
                productPlanId: Number.isFinite(Number(item.productPlanId)) && Number(item.productPlanId) > 0
                  ? Number(item.productPlanId)
                  : undefined,
                planName: typeof item.planName === 'string' && item.planName.trim() ? item.planName.trim() : undefined,
                durationInMonths: Number.isFinite(Number(item.durationInMonths)) && Number(item.durationInMonths) > 0
                  ? Number(item.durationInMonths)
                  : undefined,
                name: String(item.name ?? ''),
                price: Number(item.price),
                quantity: Number(item.quantity),
                shippingPrice: this.toNonNegative(item.shippingPrice),
                discountPrice: this.toNonNegative(item.discountPrice),
                gstTax: this.toNonNegative(item.gstTax),
                imageUrl: item.imageUrl
              }))
              .filter((i) => !!i.lineKey && Number.isFinite(i.productId) && i.productId > 0 && Number.isFinite(i.price) && i.price > 0 && Number.isFinite(i.quantity) && i.quantity > 0);
            if (restored.length > 0) {
              this.itemsSignal.set(restored);
            }
          }
        }
      } catch {
        // ignore parse/load failures
      }
    }
  }
}
