import { DOCUMENT } from '@angular/common';
import { Component, signal, ChangeDetectionStrategy, Inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { CartService } from '../core/cart.service';
import { Product } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-product-compare-page',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="compare-shell">
      <div class="head">
        <h2>Product Comparison</h2>
        <div class="compare-actions">
          <button type="button" class="download-btn" (click)="downloadPdf()">Download PDF</button>
          <button type="button" routerLink="/products" class="back-link">Back to Products</button>
        </div>
      </div>

      @if (loading()) {
        <p class="state">Loading comparison...</p>
      } @else if (message()) {
        <p class="state error">{{ message() }}</p>
      } @else if (products().length === 4) {
        <div class="compare-table">
          <div class="compare-row compare-header">
            <div class="compare-cell label-cell"></div>
            @for (product of products(); track product.productId) {
              <div class="compare-cell product-head">
                <img [src]="logoSrc(product)" [alt]="product.title" loading="lazy" decoding="async" />
                <div class="product-title">{{ product.title }}</div>
                <button type="button" class="view-link" [routerLink]="['/products', product.productId]">View Product</button>
              </div>
            }
          </div>

          @for (field of compareFields; track field.key) {
            <div class="compare-row">
              <div class="compare-cell label-cell">{{ field.label }}</div>
              @for (product of products(); track product.productId) {
                <div class="compare-cell value-cell">{{ field.value(product) }}</div>
              }
            </div>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .compare-shell { background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; }
    .head { display: flex; align-items: center; justify-content: space-between; gap: .7rem; margin-bottom: .8rem; }
    .head h2 { margin: 0; color: #173e4a; }
    .compare-actions { display: inline-flex; gap: .6rem; align-items: center; }
    .download-btn {
      border-radius: 999px;
      padding: .4rem 1rem;
      border: 1px solid #ff0000;
      background: #ff0000;
      color: #fff;
      font-weight: 700;
      cursor: pointer;
    }
    .back-link {
      text-decoration: none;
      border: 1px solid #bfd3dd;
      border-radius: .45rem;
      padding: .35rem .6rem;
      color: #1f4855;
      font-weight: 700;
      background: #fff;
      cursor: pointer;
      font: inherit;
    }
    .state { margin: .4rem 0; color: #214652; font-weight: 600; }
    .state.error { color: #b53939; }

    .compare-table {
      overflow-x: auto;
      border: 1px solid #e3edf2;
      border-radius: .85rem;
    }
    .compare-row {
      display: grid;
      grid-template-columns: 220px repeat(4, minmax(220px, 1fr));
      border-bottom: 1px solid #e6eef3;
      background: #fff;
    }
    .compare-row:nth-child(even) { background: #fffdf0; }
    .compare-row:last-child { border-bottom: none; }
    .compare-cell {
      padding: .8rem .9rem;
      border-right: 1px solid #e6eef3;
      color: #2d4e58;
      font-size: .92rem;
      line-height: 1.4;
      min-height: 56px;
      display: flex;
      align-items: center;
    }
    .compare-cell:last-child { border-right: none; }
    .compare-header .compare-cell { background: #ffffff; }
    .label-cell {
      font-weight: 800;
      color: #1d3942;
      background: #2f2f2f;
      color: #ffffff;
      border-right: 1px solid rgba(255,255,255,0.2);
      align-items: center;
    }
    .product-head {
      flex-direction: column;
      align-items: flex-start;
      gap: .45rem;
      background: #ffffff;
    }
    .product-head img {
      width: 100%;
      aspect-ratio: 16 / 10;
      object-fit: cover;
      border-radius: .5rem;
      border: 1px solid #d7e6ed;
    }
    .product-title { font-weight: 700; color: #173e4a; }
    .view-link {
      border: 1px solid #ff0000;
      background: #fff;
      color: #ff0000;
      padding: .25rem .7rem;
      border-radius: .5rem;
      font-weight: 700;
      cursor: pointer;
      text-decoration: none;
    }
    .value-cell { align-items: flex-start; }

    @media (max-width: 980px) {
      .head { flex-direction: column; align-items: flex-start; }
      .compare-row { grid-template-columns: 180px repeat(4, minmax(200px, 1fr)); }
    }
    @media (max-width: 767px) {
      .compare-shell { padding: .7rem; }
      .compare-actions { width: 100%; justify-content: space-between; }
      .compare-row { grid-template-columns: 160px repeat(4, minmax(180px, 1fr)); }
    }

    @media print {
      @page { size: A4 landscape; margin: 10mm; }
      .compare-actions { display: none; }
      .view-link { display: none; }
      .compare-shell { border: none; padding: 0; }
      .compare-table { border: none; }
      .compare-row { break-inside: avoid; grid-template-columns: 180px repeat(4, minmax(160px, 1fr)); }
      .compare-cell { padding: .45rem .5rem; font-size: .78rem; }
      .label-cell { font-size: .78rem; }
      .product-head img { aspect-ratio: 4 / 3; }
      .product-title { font-size: .85rem; }
    }
  `
})
export class ProductComparePageComponent implements OnDestroy {
  readonly loading = signal(true);
  readonly message = signal('');
  readonly products = signal<Product[]>([]);
  readonly placeholderImage = 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=60';
  readonly compareFields = [
    { key: 'productId', label: 'Product ID', value: (p: Product) => this.formatText(`${p.productId}`) },
    { key: 'title', label: 'Title', value: (p: Product) => this.formatText(p.title) },
    { key: 'productCategoryName', label: 'Category', value: (p: Product) => this.formatText(p.productCategoryName) },
    { key: 'productCategoryId', label: 'Category ID', value: (p: Product) => this.formatText(`${p.productCategoryId}`) },
    { key: 'subcategoryId', label: 'Subcategory ID', value: (p: Product) => this.formatText(p.subcategoryId ? `${p.subcategoryId}` : '-') },
    { key: 'price', label: 'Price', value: (p: Product) => this.formatCurrency(p.price) },
    { key: 'shippingPrice', label: 'Shipping Price', value: (p: Product) => this.formatCurrency(p.shippingPrice) },
    { key: 'discountPrice', label: 'Discount Price', value: (p: Product) => this.formatCurrency(p.discountPrice) },
    { key: 'gstTax', label: 'GST Tax', value: (p: Product) => this.formatCurrency(p.gstTax) },
    { key: 'whatisit', label: 'Description', value: (p: Product) => this.formatText(p.whatisit) },
    { key: 'keyFeatures', label: 'Key Features', value: (p: Product) => this.formatText(p.keyFeatures) },
    { key: 'whereisused', label: 'Where Used', value: (p: Product) => this.formatText(p.whereisused) },
    { key: 'sensorTypes', label: 'Sensor Types', value: (p: Product) => this.formatList(p.sensorTypes) },
    { key: 'interfaceTypes', label: 'Interface Types', value: (p: Product) => this.formatList(p.interfaceTypes) }
  ];

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: ApiService,
    private readonly cart: CartService,
    private readonly toast: ToastService,
    @Inject(DOCUMENT) private readonly document: Document
  ) {
    this.document.body.classList.add('print-compare');

    const idsRaw = this.route.snapshot.queryParamMap.get('ids') ?? '';
    const ids = idsRaw
      .split(',')
      .map((v) => Number(v.trim()))
      .filter((v) => Number.isFinite(v) && v > 0);
    const uniqueIds = [...new Set(ids)].slice(0, 4);

    if (uniqueIds.length !== 4) {
      this.loading.set(false);
      this.message.set('Please select exactly 4 products from the products page.');
      return;
    }

    this.api.getProducts().subscribe({
      next: (items) => {
        const selected = items.filter((item) => uniqueIds.includes(item.productId));
        this.products.set(selected);
        if (selected.length !== 4) {
          this.message.set('Selected products could not be loaded.');
        } else {
          this.message.set('');
        }
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.message.set('Unable to load products for comparison.');
      }
    });
  }

  ngOnDestroy(): void {
    this.document.body.classList.remove('print-compare');
  }

  logoSrc(product: Product): string {
    const value = product.logoFileNameBase64?.trim();
    return value ? `data:image/png;base64,${value}` : this.placeholderImage;
  }

  addToCart(product: Product): void {
    this.cart.addItem(
      {
        productId: product.productId,
        isSoftware: product.isApp === true,
        name: product.title,
        price: product.price,
        shippingPrice: product.shippingPrice,
        discountPrice: product.discountPrice,
        gstTax: product.gstTax,
        imageUrl: this.logoSrc(product)
      },
      1
    );
    this.toast.show(`${product.title} added to cart.`);
  }

  downloadPdf(): void {
    if (typeof window === 'undefined') {
      return;
    }
    window.print();
  }

  private formatText(value?: string | null): string {
    const trimmed = (value ?? '').toString().trim();
    return trimmed.length ? trimmed : '-';
  }

  private formatList(list?: string[] | null): string {
    if (!list || list.length === 0) {
      return '-';
    }
    return list.filter((item) => item && item.trim().length > 0).join(', ') || '-';
  }

  private formatBool(value?: boolean | null): string {
    if (value === undefined || value === null) {
      return '-';
    }
    return value ? 'Yes' : 'No';
  }

  private formatCurrency(value?: number | null): string {
    const numeric = Number(value ?? 0);
    if (!Number.isFinite(numeric)) {
      return '-';
    }
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(numeric);
  }
}
